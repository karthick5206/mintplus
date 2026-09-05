package com.mintplus.view.Products;

import android.graphics.Typeface;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.google.gson.Gson;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.CommonResponse;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Products.adapter.ProductDetailAdapter;

import java.util.ArrayList;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import ozaydin.serkan.com.image_zoom_view.ImageViewZoom;
import ru.nikartm.support.BadgePosition;
import ru.nikartm.support.ImageBadgeView;


public class ProductDetailFragment extends Fragment implements View.OnClickListener, onTopsellingClick {

    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;

    @BindView(R.id.productname)
    AppCompatTextView mProductname;
    @BindView(R.id.contentlayout)
    LinearLayout mContentLayout;
    @BindView(R.id.price)
    AppCompatTextView mPrice;
    @BindView(R.id.inclusive)
    AppCompatTextView mInclusive;
    @BindView(R.id.description)
    AppCompatTextView mDescription;
    @BindView(R.id.productimage)
    ImageViewZoom mProductImage;
    @BindView(R.id.allproducts)
    RecyclerView mProductdetailList;
    @BindView(R.id.bottomlayout)
    LinearLayout mAddtoCartLayout;
    @BindView(R.id.ibv_icon2)
    ImageBadgeView mCartIcon;

    private ProductsList mProductModel;
    private ArrayList<CommonResponse> mProductsImagesList = new ArrayList<>();
    private MintDatabase mMintDatabase;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_productdetails, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mMintDatabase = MintDatabase.getInstance(getContext());
        mProductdetailList.setLayoutManager(new LinearLayoutManager(getActivity(), LinearLayoutManager.HORIZONTAL, true));

        if (getArguments() != null) {
            mProductModel = new Gson().fromJson(getArguments().getString("details"), ProductsList.class);
            if (mProductModel != null) {
                if (!TextUtils.isEmpty(mProductModel.SelectedQuantity)) {
                    mCartIcon.setBadgeValue(Integer.parseInt(mProductModel.SelectedQuantity))
                            .setBadgeOvalAfterFirst(true)
                            .setBadgeTextSize(16)
                            .setBadgePosition(BadgePosition.TOP_RIGHT)
                            .setBadgeTextStyle(Typeface.NORMAL)
                            .setShowCounter(true)
                            .setBadgePadding(4);

                }
                if (!Utils.isEmpty(mProductModel.description)) {
                    mDescription.setText(mProductModel.description);
                } else {
                    mContentLayout.setVisibility(View.GONE);
                }

                mProductname.setText(mProductModel.productname + "(" + mProductModel.CategoryName + ")");
                if (PreferenceManager.getPrefInstance(getActivity()).getShopConfigData().ShowGst == 0) {
                    double aTotalPrice = Double.parseDouble(mProductModel.price);
                    mPrice.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                } else {
                    double aSGST = 0, aCGST = 0, aIGST = 0, aTotalGST = 0, aTotalPrice = 0;
                    float aPrice = 0;
                    if (!TextUtils.isEmpty(mProductModel.SGST))
                        aSGST = Double.parseDouble(mProductModel.SGST);
                    if (!TextUtils.isEmpty(mProductModel.CGST))
                        aCGST = Double.parseDouble(mProductModel.CGST);
                    if (!TextUtils.isEmpty(mProductModel.IGST))
                        aIGST = Double.parseDouble(mProductModel.IGST);
                    aPrice = Float.parseFloat(mProductModel.price);

                    aTotalGST = aSGST + aCGST + aIGST;
                    aTotalPrice = ((aTotalGST * aPrice) / 100);
                    aTotalPrice = (aTotalPrice + aPrice);
                    mPrice.setText("\u20b9" + Math.round(aTotalPrice));
                }
                mInclusive.setText("(Inclusive of GST)");


                if (!TextUtils.isEmpty(mProductModel.productsimage)) {
                    String aImages[] = mProductModel.productsimage.split(",");
                    for (String aImageURL : aImages
                    ) {
                        CommonResponse aModel = new CommonResponse();
                        aModel.isSelected = false;
                        aModel.ImageUrl = aImageURL;
                        mProductsImagesList.add(aModel);
                    }
                    if (mProductsImagesList.size() > 0) {
                        mProductsImagesList.get(0).isSelected = true;
                        Glide.with(mProductImage.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL + mProductsImagesList.get(0).ImageUrl).into(mProductImage);
                        ProductDetailAdapter aImageQualityAda = new ProductDetailAdapter(mProductsImagesList, ProductDetailFragment.this);
                        mProductdetailList.setAdapter(aImageQualityAda);
                        mProductsImagesList.get(0).isSelected = true;
                        aImageQualityAda.notifyDataSetChanged();
                    }
                }
            }
        }
        mCartIcon.setOnClickListener(this);
    }

    @OnClick({R.id.bottomlayout, R.id.ibv_icon2})
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.ibv_icon2:
                Navigation.findNavController(getView()).navigate(R.id.action_ProductDetailFragment_to_CheckoutFragment);
                break;
            case R.id.bottomlayout:
                if (Utils.isEmpty(mProductModel.SelectedQuantity)) {
                    mProductModel.SelectedQuantity = "1";
                } else {
                    if (Integer.parseInt(mProductModel.quantity) > Integer.parseInt(mProductModel.SelectedQuantity)) {
                        if (Utils.isEmpty(mProductModel.SelectedQuantity)) {
                            mProductModel.SelectedQuantity = "1";
                        } else {
                            int aQuantityAvl = Integer.parseInt(mProductModel.SelectedQuantity);
                            aQuantityAvl = aQuantityAvl + 1;
                            mProductModel.SelectedQuantity = String.valueOf(aQuantityAvl);
                        }
                    } else
                        Utils.ShowSnackbar("Available quantity exceeds!", mParentLayout);
                }
                mCartIcon.setBadgeValue(Integer.parseInt(mProductModel.SelectedQuantity))
                        .setBadgeOvalAfterFirst(true)
                        .setBadgeTextSize(16)
                        .setBadgePosition(BadgePosition.TOP_RIGHT)
                        .setBadgeTextStyle(Typeface.NORMAL)
                        .setShowCounter(true)
                        .setBadgePadding(4);
                mMintDatabase.mCartDao().checkProductIDExist(mProductModel);
                break;
        }


    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        for (CommonResponse aModel : mProductsImagesList
        ) {
            aModel.isSelected = false;
        }
        mProductsImagesList.get(aPosition).isSelected = true;
        Glide.with(mProductImage.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL + mProductsImagesList.get(aPosition).ImageUrl).into(mProductImage);
        mProductdetailList.getAdapter().notifyDataSetChanged();
    }
}