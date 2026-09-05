package com.mintplus.view.AccountSetting.adapter;

import android.graphics.Color;
import android.graphics.PorterDuff;
import android.text.Html;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Products.adapter.ProductAdapter;

import java.util.ArrayList;

import de.hdodenhof.circleimageview.CircleImageView;

public class WishlistProductAdapter extends RecyclerView.Adapter<WishlistProductAdapter.MyViewHolder> {

    private ArrayList<ProductsList> mTopSellingList = new ArrayList<>();

    public WishlistProductAdapter(ArrayList<ProductsList> aTopSellingList) {
        this.mTopSellingList = aTopSellingList;
    }

    @NonNull
    @Override
    public WishlistProductAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.wishlist_item, parent, false);
        return new WishlistProductAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull WishlistProductAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mTopSellingList.get(position).productlogo)) {
            Glide.with(holder.mProductLogo.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL+mTopSellingList.get(position).productlogo).into(holder.mProductLogo);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).productname)) {
            holder.mProductName.setText(mTopSellingList.get(position).productname);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).CategoryName)) {
            holder.mCategoryName.setText(mTopSellingList.get(position).CategoryName);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).productname)) {
            holder.mQuantity.setText(mTopSellingList.get(position).Units);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).Favourite)) {
            if (mTopSellingList.get(position).Favourite.equalsIgnoreCase("1")) {
                holder.mFavicon.setColorFilter(Color.RED, PorterDuff.Mode.SRC_ATOP);
            } else
                holder.mFavicon.setImageResource(R.drawable.ic_favourite);
        } else
            holder.mFavicon.setImageResource(R.drawable.ic_favourite);

        if (!Utils.isEmpty(mTopSellingList.get(position).price)) {
            String aPrice = "\u20b9" + mTopSellingList.get(position).price;
            holder.mPrice.setText(Html.fromHtml(aPrice));
        }


        holder.mParentLayout.setTag(position);
    }

    @Override
    public int getItemCount() {
        return mTopSellingList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder {

        private RelativeLayout mParentLayout;
        private CircleImageView mProductLogo;
        private AppCompatTextView mPrice, mProductName, mQuantity, mAddQuantity,mCategoryName;
        private AppCompatImageView mFavicon;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);

            mAddQuantity = itemView.findViewById(R.id.tvQty);
            mParentLayout = itemView.findViewById(R.id.parentlayout);
            mProductLogo = itemView.findViewById(R.id.productlogo);
            mProductName = itemView.findViewById(R.id.productname);
            mQuantity = itemView.findViewById(R.id.quantity);
            mFavicon = itemView.findViewById(R.id.favicon);
            mPrice = itemView.findViewById(R.id.price);
            mCategoryName = itemView.findViewById(R.id.categoryname);
            mQuantity = itemView.findViewById(R.id.quantity);
        }


    }
}