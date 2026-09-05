package com.mintplus.view.Products.adapter;

import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.text.Html;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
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

import java.util.ArrayList;

import de.hdodenhof.circleimageview.CircleImageView;

public class ProductAdapter extends RecyclerView.Adapter<ProductAdapter.MyViewHolder> {

    private ArrayList<ProductsList> mTopSellingList = new ArrayList<>();
    private onTopsellingClick monTopsellingClick;

    public ProductAdapter(ArrayList<ProductsList> aTopSellingList, onTopsellingClick aonTopsellingClick) {
        this.mTopSellingList = aTopSellingList;
        this.monTopsellingClick = aonTopsellingClick;
    }

    @NonNull
    @Override
    public ProductAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.home_topselling_item, parent, false);
        return new ProductAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull ProductAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mTopSellingList.get(position).productlogo)) {
            Glide.with(holder.mProductLogo.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL + mTopSellingList.get(position).productlogo).into(holder.mProductLogo);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).productname)) {
            holder.mProductName.setText(mTopSellingList.get(position).productname);
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).Favourite)) {
            if (mTopSellingList.get(position).Favourite.equalsIgnoreCase("1")) {
                holder.mFavicon.setColorFilter(Color.RED, PorterDuff.Mode.SRC_ATOP);
            } else
                holder.mFavicon.setImageResource(R.drawable.ic_favourite);
        } else
            holder.mFavicon.setImageResource(R.drawable.ic_favourite);


        if (!Utils.isEmpty(mTopSellingList.get(position).Units)) {
            holder.mQuantity.setText(mTopSellingList.get(position).Units);
        }

        String aSellingPrice = mTopSellingList.get(position).price;
        String aMRPPrice = mTopSellingList.get(position).mrp;
        if (!Utils.isEmpty(aSellingPrice) && !Utils.isEmpty(aMRPPrice)) {
            if (aSellingPrice.equalsIgnoreCase(aMRPPrice)) {
                holder.mBothLayout.setVisibility(View.GONE);
                holder.mPrice.setVisibility(View.VISIBLE);
                holder.mPrice.setText(Html.fromHtml("\u20b9" + aSellingPrice));
            } else {
                holder.mPrice.setVisibility(View.GONE);
                holder.mBothLayout.setVisibility(View.VISIBLE);
                holder.mSellingPrice.setText(Html.fromHtml("\u20b9" + aSellingPrice));
                holder.mMrpPrice.setText(Html.fromHtml(aMRPPrice));
                holder.mMrpPrice.setPaintFlags(holder.mMrpPrice.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);
            }
        } else {
            holder.mBothLayout.setVisibility(View.GONE);
            holder.mPrice.setVisibility(View.VISIBLE);
            holder.mPrice.setText(Html.fromHtml("\u20b9" + aSellingPrice));
        }

        if (!Utils.isEmpty(mTopSellingList.get(position).SelectedQuantity)) {
            holder.mAddQuantity.setText(mTopSellingList.get(position).SelectedQuantity);
        } else {
            holder.mAddQuantity.setText("0");
        }

        holder.mParentLayout.setTag(position);
    }

    @Override
    public int getItemCount() {
        return mTopSellingList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        private LinearLayout mPriceLayout, mBothLayout;
        private RelativeLayout mParentLayout;
        private CircleImageView mProductLogo;
        private AppCompatTextView mCategoryName, mPrice, mProductName, mQuantity, mAddQuantity, mSellingPrice, mMrpPrice;
        private AppCompatImageView mFavicon, mMinus, mPlus;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mMinus = itemView.findViewById(R.id.ivMinus);
            mPlus = itemView.findViewById(R.id.ivPlus);
            mAddQuantity = itemView.findViewById(R.id.tvQty);
            mParentLayout = itemView.findViewById(R.id.parentlayout);
            mProductLogo = itemView.findViewById(R.id.productlogo);
            mCategoryName = itemView.findViewById(R.id.categoryname);
            mProductName = itemView.findViewById(R.id.productname);
            mQuantity = itemView.findViewById(R.id.quantity);
            mFavicon = itemView.findViewById(R.id.favicon);
            mPrice = itemView.findViewById(R.id.sellingprice);
            mSellingPrice = itemView.findViewById(R.id.sellingpricela);
            mMrpPrice = itemView.findViewById(R.id.mrppricela);
            mPriceLayout = itemView.findViewById(R.id.pricelayout);
            mBothLayout = itemView.findViewById(R.id.bothlayout);
            mFavicon.setOnClickListener(this);
            mPlus.setOnClickListener(this);
            mMinus.setOnClickListener(this);
            mParentLayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            if (v.getId() == R.id.ivPlus)
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 1, 1);
            else if (v.getId() == R.id.ivMinus)
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 2, 1);
            else if (v.getId() == R.id.parentlayout)
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 3, 1);
            else
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 4, 1);
        }
    }
}
